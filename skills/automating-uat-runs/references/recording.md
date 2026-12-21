# Recording a run

Record when a stakeholder asked to see the run. A recording corroborates a
result; it never passes a case, because a video shows what was painted, not
what was stored.

| Rule | Why |
|---|---|
| One continuous recording per feature, from sign-in to sign-out | a cut hides what happened between two cases |
| One chapter per scenario; the script writes each chapter's title and second offset into the observation file under `chapters` | a viewer finds a case without watching the whole file |
| A clip per case is cut from that recording, never recorded on its own | a separate take is a different run |
| A slow-motion setting, and a hold of a second or more after each assertion | a viewer has to be able to read the screen |
| The recorded attempt uses fresh subjects; rehearse on others first | a rehearsal leaves state the recording would pass on |
| Tokens, cookies and personal data stay off the screen, or the recording stays out of the repo | a recording is shared further than a log |

Before citing a recording, check that it plays:

```bash
ffprobe -v error -show_entries format=duration -of csv=p=0 <file>
```

A non-zero exit or a duration of zero means there is no recording: say so, and
do not cite it. Without `ffprobe`, open the file and say that it was checked by
eye.

Recordings are large. Keep them out of version control unless the repo already
tracks them, and write the file's SHA-256 next to its path in the report so a
copy can be matched to the run.
