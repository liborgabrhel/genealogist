# Font versioning

The app serves its fonts itself, from `public/fonts/`. The address of a font carries its version as a
query parameter, e.g. `?v=1.0.0`, so the browser can cache the file and still download a new one when
the version changes.

| Family         | For                          | Files                                      | Version | From                                  |
| -------------- | ---------------------------- | ------------------------------------------ | ------- | ------------------------------------- |
| IBM Plex Sans  | the interface                | `IBMPlexSans-*`: 400, 500, 600             | 2.0.0   | `@ibm/plex-sans`, `fonts/complete`    |
| Source Serif 4 | names and titles             | `SourceSerif4-*`: variable, two alphabets  | 5.3.2   | `@fontsource-variable/source-serif-4` |
| IBM Plex Mono  | call numbers, files          | `IBMPlexMono-Regular`                      | 1.1.0   | IBM's release                         |

The version is that of the package the file was copied from. The packages are not dependencies of the
app. **The files are copied as they are, never subset or converted**: the licences reserve the names
_Plex_ and _Source_ for the original files. The licences lie beside them: `license.txt` for IBM Plex,
`SourceSerif4-license.txt` for Source Serif, whose copyright notice is only in the metadata of the
font files.

`SourceSerif4-Latin` and `SourceSerif4-LatinExtended` are one font. The `unicode-range` of each says
which letters it holds, and Czech needs both. A new version may divide them differently, so take the
ranges from the `opsz.css` of its package.

## How to update the font version

1. Replace the file in `public/fonts/`.
2. Update the font version in the font url in the [`app/actions/public/styles/fonts.css`](../app/actions/public/styles/fonts.css) file.
3. Update the font version in the font url in the [`app/utils/preload-fonts.ts`](../app/utils/preload-fonts.ts) file, if the font is there.
4. Update the table above.

Note: Inconsistent font urls can cause the browser to download the font file multiple times.

## What is preloaded

Only the files every page shows at once. A preloaded file that a page does not use is downloaded for
nothing, and one that is missing here only arrives a moment later.
