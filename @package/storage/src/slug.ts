export const slugit = (str: string) =>
  str
    .replace(/[^\w\s]/gim, '')
    .replace(/\s{1,}/gim, '-')
    .toLowerCase()

/** The public url of a lecture, shared by the site and the archive so that both agree on it */
export const lecturePath = (lecture: { title: string; host: { name: string } }) => ({
  host: slugit(lecture.host.name),
  slug: slugit(lecture.title),
})
