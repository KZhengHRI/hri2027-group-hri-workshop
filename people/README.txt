People folders

Each speaker and organizer has a folder under people/speakers/ and people/organizers/.
In each folder:
  a photo    drop any image here (jpg, png, webp, avif); any file name works
  bio.txt    the bio, plain text; one paragraph per line (a blank line between paragraphs also works)

After adding or replacing a photo, run from the project root:
  python3 tools/optimize_photos.py
It creates the web-sized photo.jpg that the site uses and moves your original into originals/.

Name, title, and homepage link are in data/organizers.json and data/speakers.json.
The display order on the site follows the order in those JSON files.
Without a photo the site shows the person's initials.
