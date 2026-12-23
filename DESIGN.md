# WalkSafe design

Apple-native structure with trail signage. Tokens live in `frontend/src/constants/theme.ts`; shared pieces in `frontend/src/components/ui/`.

## Rules
- **Trail yellow** (`trail`) means one thing: the route, and the button that starts following it.
- **The sign** (`Sign`) is a forest green panel with a painted inner line, the same in light and dark. It names a place or gives an instruction. One per screen.
- **Overpass** is only for signs. Everything else is San Francisco at Apple's text styles (`type`).
- **Green** (`tint`) marks things you can tap. **Red** is for emergencies, destructive actions and errors.
- **Icons** are SF Symbols through `Icon`, with an Ionicons fallback on Android.
- Lists are inset grouped (`Section`, `Row`). Sheets, switches, alerts and action sheets are the system's own.
- Touch targets are at least 44 pt. Layouts are checked at accessibility text sizes.

## Words
- Never call a street or route safe. The app has no crime or lighting data.
- Errors say what happened and what to do next.
- Backend tags are renamed for display in `utils/tags.ts` (Shadow is "Shade", No Pollution is "Clean air").

## Map
- Camera following is done in the screens. `followUserLocation={false}` is read as true by @rnmapbox/maps 10.1 on the new architecture.
- The camera ignores moves while its screen is covered, so Home waits until it is visible.
- Positions come from `useLivePosition`, which resubscribes when iOS silently stops sending them.
