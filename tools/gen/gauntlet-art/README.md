# Gauntlet cursors

steel-sheet.png is Matthew's painted sheet (pointing, open, fist on magenta), made in ChatGPT from the
prompt in the chat of 6 Dec 2026. The pictures in js/cursor.js are cut from it:

1. cut.py: key out the magenta and split the three hands.
2. defringe.py: grey out the pink edge left by the key.
3. bronze.py: Root's bronze set, steel recoloured to bronze and the leather cuff to green cloth.
4. size.py: shrink to cursor size (32 px tall, 64 for sharp screens), dark outline, small shadow.

Run them in that order from a folder holding src.png (a copy of steel-sheet.png); the last step in
the chat packed the PNGs into ART with the fingertip (pointing) or the middle of the hand as the click
point. tools/gen/gauntlets.py is the older drawn set, kept for reference.
