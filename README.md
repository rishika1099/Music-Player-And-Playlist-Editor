# LoopDeck

**Subject**  Java Programming

**Concepts**  LinkedList playlists, ArrayDeque stacks for undo and redo, and two-stack history navigation

Play local audio, navigate listening history and edit playlists with undo and redo.

**[Open the live app](https://rishika1099.github.io/Music-Player-And-Playlist-Editor/)** | [Java source](src/main/java/App.java) | [Tests](src/test/java/AppTest.java)

![LoopDeck sample session](preview.png)

## Workflow and architecture

```mermaid
flowchart TD
    N0["Local files or ambient sounds"] --> N1["LinkedList playlist"] --> N2["Selected track"] --> N3["Browser audio playback"]
    N1 <--> N4["Undo and redo stacks"]
    N2 <--> N5["Back and forward stacks"]
    N1 --> N6["Ordered CSV of track names"]
```

## Using the app

Choose one of 12 ambient sounds, select multiple local songs with **Add songs**, or import audio from a folder with **Add folder** on supported browsers. You can add more tracks at any time. Restore sounds adds back any missing samples without removing your songs. The built-in examples are locally generated noise textures, with no music recordings. Playback depends on browser codec support. Use the up and down controls to reorder tracks, shuffle the list, or remove an item. Undo and redo operate on edits. Back and forward follow listening history independently.

A Java LinkedList tracks the playing order. Two pairs of stacks manage the last 80 edits and navigation history. Browser audio playback uses temporary object URLs. Tracks stay in the current tab and disappear on reload. Export saves an ordered CSV of track names only.

## Development

The Java logic runs in the browser. Maven compiles it to an ES module with [TeaVM](https://teavm.org/). The interface uses native browser APIs. This is a single-device demonstration with no backend or multi-user sync.

Use JDK 21 and Maven 3.9 or newer from the repository root.

\`\`\`sh
mvn clean package
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
\`\`\`

Open [localhost](http://127.0.0.1:8000/). Run \`mvn test\` for the Java unit tests. Rebuild and commit \`docs/engine.js\` after editing Java. GitHub Pages serves \`docs/\` from \`main\`.
