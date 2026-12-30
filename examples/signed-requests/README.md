# Example: signed requests

A provider that speaks OpenAI's API but wants every request signed, and lists models its own way. `request()` adds
the signature headers; the body is never passed to the adapter.

Change the address in `adapter.json`, then:

    dibble adapter install .     # while writing it: edits are picked up
    dibble adapter pack          # makes a .dpa to share

Test (from the repository's root): `bun test test/signed-requests.test.ts`
