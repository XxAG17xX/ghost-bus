# prepare_trip_end.py
# the city screen counted trips that started hours ago, because the nta can keep a finished trip in its feed.
# this writes trip_end.json (trip id -> seconds after midnight at its last stop) from the t/ files
# that prepare_times.py made, so the city check can skip trips that should already have finished.
# run it like this:  python prepare_trip_end.py <the public/gtfs folder>

import glob
import json
import os
import sys

folder = sys.argv[1]
ends = {}
for path in glob.glob(os.path.join(folder, "t", "*.json")):
    with open(path, encoding="utf-8") as f:
        route = json.load(f)
    for trip_id, (pattern, seconds) in route["trips"].items():
        ends[trip_id] = seconds[-1]  # the time at its last stop

with open(os.path.join(folder, "trip_end.json"), "w", encoding="utf-8") as f:
    json.dump(ends, f, separators=(",", ":"))
print("trips:", len(ends))
