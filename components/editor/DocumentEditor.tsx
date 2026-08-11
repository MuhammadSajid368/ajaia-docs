"use client";

import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import type { JSONContent } from "@tiptap/react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  EditorHeader,
  type SaveStatus,
} from "@/components/editor/EditorHeader";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import type { DocumentDetail } from "@/lib/documents/types";
import {
  coerceTipTapContent,
  type TipTapJSON,
} from "@/lib/documents/tiptap";

const AUTOSAVE_DEBOUNCE_MS = 750;

type DocumentEditorProps = {
  document: DocumentDetail;
};

export function DocumentEditor({ document: doc }: DocumentEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(doc.title);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("loading");
  const [saveError, setSaveError] = useState<string | null>(null);

  const initialContent = coerceTipTapContent(doc.content);
  const latestContentRef = useRef<TipTapJSON>(initialContent);
  const lastSavedJsonRef = useRef(JSON.stringify(initialContent));
  const dirtyRef = useRef(false);
  const saveVersionRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const pendingAfterSaveRef = useRef(false);

  const canRename = doc.role === "owner";
  const canShare = doc.role === "owner";
  const canEdit = doc.role === "owner" || doc.role === "shared";

  const performSave = useCallback(async () => {
    if (!canEdit) return;

    const content = latestContentRef.current;
    const serialized = JSON.stringify(content);

    if (serialized === lastSavedJsonRef.current) {
      dirtyRef.current = false;
      setSaveStatus("saved");
      setSaveError(null);
      return;
    }

    if (inFlightRef.current) {
      pendingAfterSaveRef.current = true;
      return;
    }

    const version = ++saveVersionRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    inFlightRef.current = true;
    pendingAfterSaveRef.current = false;

    setSaveStatus("saving");
    setSaveError(null);

    try {
      const response = await fetch(`/api/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        signal: controller.signal,
      });

      if (version !== saveVersionRef.current) {
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        error?: { message?: string; code?: string };
      } | null;

      if (!response.ok) {
        dirtyRef.current = true;
        setSaveStatus("error");
        setSaveError(mapSaveError(response.status, payload?.error?.code));
        return;
      }

      lastSavedJsonRef.current = serialized;
      dirtyRef.current = false;
      setSaveStatus("saved");
      setSaveError(null);
    } catch (error) {
      if (isAbortError(error)) {
        return;
      }
      if (version !== saveVersionRef.current) {
        return;
      }
      dirtyRef.current = true;
      setSaveStatus("error");
      setSaveError("Unable to save changes. Please try again.");
    } finally {
      if (version === saveVersionRef.current) {
        inFlightRef.current = false;
        const stillDirty =
          JSON.stringify(latestContentRef.current) !==
          lastSavedJsonRef.current;
        if (pendingAfterSaveRef.current || stillDirty) {
          pendingAfterSaveRef.current = false;
          void performSave();
        }
      }
    }
  }, [canEdit, doc.id]);

  const scheduleSave = useCallback(() => {
    setSaveStatus("saving");

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      void performSave();
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [performSave]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2] },
      }),
      Underline,
      Placeholder.configure({
        placeholder: "Start writing your document...",
      }),
    ],
    content: initialContent as JSONContent,
    editable: canEdit,
    editorProps: {
      attributes: {
        class: "document-editor-prose focus:outline-none min-h-[55vh]",
        "aria-label": "Document content",
      },
    },
    onCreate: () => {
      // Editor ready with loaded TipTap JSON — mark as saved.
      setSaveStatus("saved");
    },
  });

  useEffect(() => {
    if (!editor) return;

    const handler = () => {
      const json = editor.getJSON() as TipTapJSON;
      latestContentRef.current = json;
      dirtyRef.current = true;
      scheduleSave();
    };

    editor.on("update", handler);
    return () => {
      editor.off("update", handler);
    };
  }, [editor, scheduleSave]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      abortRef.current?.abort();
      if (
        canEdit &&
        dirtyRef.current &&
        JSON.stringify(latestContentRef.current) !== lastSavedJsonRef.current
      ) {
        void fetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: latestContentRef.current }),
          keepalive: true,
        });
      }
    };
  }, [canEdit, doc.id]);

  useEffect(() => {
    function onVisibility() {
      if (
        globalThis.document.visibilityState === "hidden" &&
        dirtyRef.current
      ) {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        void performSave();
      }
    }

    window.addEventListener("visibilitychange", onVisibility);
    return () => window.removeEventListener("visibilitychange", onVisibility);
  }, [performSave]);

  async function flushAndGoHome() {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (
      dirtyRef.current ||
      inFlightRef.current ||
      JSON.stringify(latestContentRef.current) !== lastSavedJsonRef.current
    ) {
      await performSave();
    }

    router.push("/documents");
    router.refresh();
  }

  return (
    <div className="-mx-4 flex min-h-[calc(100vh-4rem)] flex-col bg-[#f0eeea] sm:-mx-6 lg:mx-0">
      <EditorHeader
        documentId={doc.id}
        title={title}
        canRename={canRename}
        canShare={canShare}
        saveStatus={saveStatus}
        saveError={saveError}
        onTitleChange={setTitle}
        onTitleSaved={setTitle}
        onNavigateHome={flushAndGoHome}
      />

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-0 sm:px-4 sm:py-6">
        <div className="flex flex-1 flex-col overflow-hidden border border-zinc-200 bg-white shadow-sm sm:rounded-xl">
          <EditorToolbar editor={editor} />
          <div className="flex-1 overflow-y-auto px-5 py-8 sm:px-12 sm:py-12">
            <EditorContent editor={editor} />
          </div>
        </div>

        <p className="mt-3 px-4 text-center text-xs text-zinc-500 sm:px-0">
          {doc.role === "owner"
            ? "Owned by you · Changes autosave"
            : `Shared by ${doc.owner.name} · Changes autosave`}
        </p>
      </div>
    </div>
  );
}

function mapSaveError(status: number, code?: string): string {
  if (
    status === 401 ||
    status === 403 ||
    code === "UNAUTHORIZED" ||
    code === "FORBIDDEN"
  ) {
    return "You don't have access to this document.";
  }
  if (status === 404 || code === "NOT_FOUND") {
    return "Document not found.";
  }
  if (status === 400 || code === "VALIDATION") {
    return "Unable to save changes. Content may be invalid.";
  }
  return "Unable to save changes. Please try again.";
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "AbortError"
  );
}
