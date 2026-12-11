# Seed: answer `Accept: text/markdown` with markdown that keeps the data

Jeff and Claude, 2026-12-11 (issue #13). Every `Accept` gets the same HTML today. A fetch
tool that converts pages to markdown loses the rels and microdata, and ikat has each
page's header say so and tell the agent to fetch the HTML instead.

If agents still act on the converted text, the next step is to serve markdown when
`text/markdown` is asked for. That markdown would write the relations and data out, for
example as link titles or a list of properties after each entry. Jeff called this the
fallback: try it if telling agents to curl the HTML doesn't work.

It would be a second form of the public API, so the profile would have to define it and
the two would have to stay in step. That's why it waits until it's needed. Any
experiments Jeff runs with other agents would show whether it is.
