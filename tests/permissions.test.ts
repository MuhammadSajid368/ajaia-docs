import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  can,
  OWNER_PERMISSIONS,
  SHARED_PERMISSIONS,
} from "../lib/permissions/types";

describe("permission matrix", () => {
  it("gives owners full document control", () => {
    for (const permission of OWNER_PERMISSIONS) {
      assert.equal(can("owner", permission), true);
    }
  });

  it("lets shared users read and edit only", () => {
    for (const permission of SHARED_PERMISSIONS) {
      assert.equal(can("shared", permission), true);
    }
    assert.equal(can("shared", "rename"), false);
    assert.equal(can("shared", "share"), false);
    assert.equal(can("shared", "viewShares"), false);
  });

  it("denies everything to unrelated users", () => {
    assert.equal(can("none", "read"), false);
    assert.equal(can("none", "edit"), false);
    assert.equal(can("none", "rename"), false);
    assert.equal(can("none", "share"), false);
  });
});
