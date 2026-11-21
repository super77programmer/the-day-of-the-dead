/// <reference types="vite/client" />

// The originals are optional during development. A build with either file
// includes its URL. Only clicking the download link requests the XCF.
const artwork = import.meta.env ? import.meta.glob<string>(
  '../output/cd-covers/PS5_Disc_The_Day_of_the_Dead.png',
  { eager: true, import: 'default', query: '?url&no-inline' },
) : {};
const projects = import.meta.env ? import.meta.glob<string>(
  '../output/cd-covers/PS5_Disc_The_Day_of_the_Dead.xcf',
  { eager: true, import: 'default', query: '?url&no-inline' },
) : {};

export const ddeDiscArtwork = artwork['../output/cd-covers/PS5_Disc_The_Day_of_the_Dead.png'];
export const ddeDiscProject = projects['../output/cd-covers/PS5_Disc_The_Day_of_the_Dead.xcf'];
