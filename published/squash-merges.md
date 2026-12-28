# What happens to plans when we squash or rebase?

Plans record commits: `base:` and `head:`. A squash merge or a rebase replaces the
work's commits with new ones, and the as-built was written before that happened, so its
`head:` names a commit that isn't on your main line. Once the branch is deleted, that
commit may be gone. Phoropter doesn't reconcile this today: when `head:` isn't a commit
it can find, it shows the text as written, and the as-built's anchors are shown only at
the generated commit. Plans read best on a history of meaningful commits that are
merged, not squashed. Not yet seen in a real repository.
