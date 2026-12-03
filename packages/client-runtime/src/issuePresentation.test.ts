import type { IssueDetail, IssueRelatedIssue, IssueState } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { issueRelationGroups, issueWriteAccess } from "./issuePresentation.ts";

const workflow: ReadonlyArray<IssueState> = [
  { category: "open", name: "Backlog" },
  { category: "open", name: "Todo" },
  { category: "open", name: "In Progress" },
  { category: "closed", name: "Done", closeReason: "completed" },
  { category: "closed", name: "Canceled", closeReason: "canceled" },
  { category: "closed", name: "Duplicate", closeReason: "duplicate" },
];

function issue(overrides: { writable?: boolean; setState?: boolean; states?: typeof workflow }) {
  return {
    writable: overrides.writable ?? true,
    state: { category: "open", name: "Todo" },
    states: overrides.states ?? workflow,
    capabilities: {},
    viewerPermissions: { setState: overrides.setState ?? true },
  } as unknown as IssueDetail;
}

describe("issueWriteAccess", () => {
  it("offers every other state of the issue's workflow, in the tracker's order", () => {
    expect(issueWriteAccess(issue({}), true).states.map((state) => state.name)).toEqual([
      "Backlog",
      "In Progress",
      "Done",
      "Canceled",
      "Duplicate",
    ]);
  });

  it("offers no state when the issue cannot be moved", () => {
    expect(issueWriteAccess(issue({ setState: false }), true).states).toEqual([]);
    expect(issueWriteAccess(issue({ writable: false }), true).states).toEqual([]);
    expect(issueWriteAccess(issue({}), false).states).toEqual([]);
    expect(issueWriteAccess(issue({ states: [] }), true).states).toEqual([]);
  });
});

describe("issueRelationGroups", () => {
  const related = (key: string, category: "open" | "closed"): IssueRelatedIssue =>
    ({ key, state: { category, name: category } }) as IssueRelatedIssue;

  it("counts the children read that are done, against every child the tracker counted", () => {
    const groups = issueRelationGroups({
      parent: null,
      children: [related("A-2", "closed"), related("A-3", "open"), related("A-4", "closed")],
      childrenTotal: 5,
      linked: [],
    });
    expect(groups).toMatchObject({ childrenDone: 2, childrenTotal: 5 });
  });

  it("shows nothing for a tracker without relations or an issue without any", () => {
    expect(issueRelationGroups(undefined)).toBeNull();
    expect(
      issueRelationGroups({ parent: null, children: [], childrenTotal: 0, linked: [] }),
    ).toBeNull();
  });
});
