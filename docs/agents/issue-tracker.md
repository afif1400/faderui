# Issue tracker: Linear

Issues and specs for this repo live in Linear: the owner's personal workspace, team "Personal Projects" (key `PP`), project "Fader UI". The maintainer's own work is tracked there, not in GitHub issues. GitHub issues are for people outside the project to report a bug or ask for something. Branches, commits and pull requests are implementation evidence.

## How to reach it

Use Composio with the personal account, never a built-in Linear connector (that one points at another workspace):

```sh
composio execute LINEAR_RUN_QUERY_OR_MUTATION --account personal -d '{"query_or_mutation": "<GraphQL>", "variables": {}}'
```

Look the team up by key (`teams(filter: {key: {eq: "PP"}})`) and the project by name. Do not hard-code ids in this repo.

## Conventions

- **Create an issue**: `issueCreate` with the team, the project "Fader UI" and the milestone of the design-doc project it belongs to ("2. Behavior swap (web)" and so on).
- **Read an issue**: `issue(id: "PP-123")` with description, labels, state, relations, parent, children and comments.
- **Sub-issue**: set `parentId` on the child.
- **Blocking**: `issueRelationCreate` with type `blocks`. A ticket is unblocked when every blocker is Done or Canceled.
- **Comment**: `commentCreate`. **Labels**: `issueUpdate` with `labelIds`. **Close**: move to Done with a comment that says how it was checked.
- **States**: Backlog, Todo, In Progress, In Review, Done, Canceled, Duplicate.

## When a skill says "publish to the issue tracker"

Create a Linear issue as above.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue**, including comments and relations.

## Wayfinding operations

- **Map**: one issue labelled `wayfinder:map`. **Child ticket**: a sub-issue of the map, labelled `wayfinder:<type>`.
- **Frontier**: the map's open children with no open blocker and no assignee, in map order.
- **Claim**: assign the issue. **Resolve**: comment the answer, move to Done, add a pointer to the map's "Decisions so far".
