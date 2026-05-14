# Git Repository Cleanup Instructions

## Problem
Your repository is 2.7GB because `node_modules/`, `bin/`, and `obj/` directories were accidentally committed.

## Solution: Remove from Git History

### Step 1: Remove from current index (keeps files on disk)
```powershell
# Remove node_modules from git tracking
git rm -r --cached frontend/node_modules

# Remove bin and obj directories
git rm -r --cached bin
git rm -r --cached obj

# Commit the removal
git commit -m "Remove node_modules, bin, and obj from git tracking"
```

### Step 2: Clean up git history (IMPORTANT - this removes them from all commits)
```powershell
# Install git-filter-repo if not already installed
# Download from: https://github.com/newren/git-filter-repo/releases

# Or use BFG Repo-Cleaner (easier option)
# Download from: https://rtyley.github.io/bfg-repo-cleaner/

# Using BFG (recommended):
# 1. Download bfg.jar
# 2. Run:
java -jar bfg.jar --delete-folders node_modules --no-blob-protection
java -jar bfg.jar --delete-folders bin --no-blob-protection
java -jar bfg.jar --delete-folders obj --no-blob-protection

# 3. Clean up
git reflog expire --expire=now --all
git gc --prune=now --aggressive
```

### Step 3: Force push to GitHub
```powershell
# WARNING: This rewrites history. Coordinate with your team!
git push origin main --force
```

## Alternative: Start Fresh (Easier but loses history)

If you don't need the git history:

```powershell
# 1. Delete .git folder
Remove-Item -Recurse -Force .git

# 2. Initialize new repo
git init
git add .
git commit -m "Initial commit (cleaned)"

# 3. Push to GitHub
git remote add origin <your-github-url>
git branch -M main
git push -u origin main --force
```

## Verify Your .gitignore

Your `.gitignore` already has the right entries, but make sure they're working:

```powershell
# Test what would be added
git add --dry-run .

# Should NOT show any files from:
# - frontend/node_modules/
# - bin/
# - obj/
```

## After Cleanup

Your repository should be under 50MB instead of 2.7GB!
