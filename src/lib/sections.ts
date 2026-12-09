/** Section registry: drives the header nav, the command palette and scroll-spy. Ids are legacy anchors. */
export const sections = [
  { id: 'projects', label: 'Work', key: 'work', nav: true },
  { id: 'experience', label: 'Experience', key: 'experience', nav: true },
  { id: 'skills', label: 'Skills', key: 'skills', nav: true },
  { id: 'about', label: 'About', key: 'about', nav: true },
  { id: 'contact', label: 'Contact', key: 'contact', nav: 'cta' },
] as const;
