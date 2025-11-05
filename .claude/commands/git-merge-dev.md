---
description: Update README, commit changes, merge current branch to dev, push dev, and create new branch
argument-hint: [new-branch-name]
allowed-tools: Bash(git *)
---

# Git Merge to Dev Workflow

Automates the complete workflow of updating documentation, committing current changes, merging to dev branch, pushing updates, and creating a new feature branch.

## Workflow Steps

1. **Check Current Branch**
   - Run `git branch --show-current` to identify the current working branch
   - Store the branch name for later checkout

2. **Review Current Changes**
   - Run `git status` to see all uncommitted changes
   - Run `git diff` to review the changes in detail

3. **Switch to Dev Branch**
   - Run `git checkout dev`
   - Verify you're on the dev branch with `git branch --show-current`

4. **Merge Feature Branch into Dev**
   - Run `git merge <original-branch>` to merge the working branch into dev
   - If there are merge conflicts, pause and ask for user guidance
   - Verify the merge was successful with `git log --oneline -5`

5. **Return to Original Branch**
    - Run `git checkout <original-branch>` to return to the working branch

6. **Create New Feature Branch**
    - Run `git checkout -b $ARGUMENTS` to create and switch to the new branch
    - The new branch name is provided as an argument
    - Confirm the new branch was created with `git branch --show-current`

7. **Delete Old Feature Branch**
    - Run `git branch -d <original-branch>` to delete the old working branch
    - If the branch hasn't been fully merged, use `git branch -D <original-branch>` to force delete
    - Confirm the deletion with `git branch -a` to show remaining branches

13. **Summary Report**
    - Provide a clear summary of all actions taken:
      - Original branch name and deletion status
      - README update details
      - Commit messages created
      - Merge status
      - New branch created

## Important Notes

- **Merge Conflicts**: If conflicts occur during the merge, the workflow will pause and request manual resolution before continuing
- **Conventional Commits**: This workflow follows the Conventional Commits specification
- **Argument Required**: You must provide a new branch name as an argument when invoking this command

