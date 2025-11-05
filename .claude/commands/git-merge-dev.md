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

3. **Update README File**
   - Analyze all the changes made in this branch
   - Update the README.md file to document any user-facing feature or installation required.

4. **Commit README Changes**
   - Stage the README with `git add README.md`
   - Commit with `git commit -m "docs: update README with recent changes"`
   - Verify commit with `git log --oneline -1`

5. **Review Remaining Changes**
   - Run `git status` again to see any other uncommitted changes
   - Run `git diff` to review remaining changes in detail

6. **Commit Remaining Changes**
   - Analyze the changes and determine appropriate commit type:
     - `feat:` for new features
     - `fix:` for bug fixes
     - `docs:` for documentation changes
     - `style:` for formatting changes
     - `refactor:` for code refactoring
     - `test:` for test additions/changes
     - `chore:` for maintenance tasks
   - Stage all changes with `git add -A`
   - Create a descriptive commit message following conventional commits
   - Commit with `git commit -m "type: descriptive message"`

7. **Switch to Dev Branch**
   - Run `git checkout dev`
   - Verify you're on the dev branch with `git branch --show-current`

8. **Merge Feature Branch into Dev**
   - Run `git merge <original-branch>` to merge the working branch into dev
   - If there are merge conflicts, pause and ask for user guidance
   - Verify the merge was successful with `git log --oneline -5`

9. **Push Dev Branch to Origin**
   - Run `git push origin dev`
   - Confirm the push was successful

10. **Return to Original Branch**
    - Run `git checkout <original-branch>` to return to the working branch

11. **Create New Feature Branch**
    - Run `git checkout -b $ARGUMENTS` to create and switch to the new branch
    - The new branch name is provided as an argument
    - Confirm the new branch was created with `git branch --show-current`

12. **Delete Old Feature Branch**
    - Run `git branch -d <original-branch>` to delete the old working branch
    - If the branch hasn't been fully merged, use `git branch -D <original-branch>` to force delete
    - Confirm the deletion with `git branch -a` to show remaining branches

13. **Summary Report**
    - Provide a clear summary of all actions taken:
      - Original branch name and deletion status
      - README update details
      - Commit messages created
      - Merge status
      - Push status
      - New branch created

## Important Notes

- **README Updates**: The README will be automatically updated based on the changes in your branch before any commits are made
- **Merge Conflicts**: If conflicts occur during the merge, the workflow will pause and request manual resolution before continuing
- **Branch Protection**: Ensure you have permission to push to the dev branch
- **Conventional Commits**: This workflow follows the Conventional Commits specification
- **Argument Required**: You must provide a new branch name as an argument when invoking this command

