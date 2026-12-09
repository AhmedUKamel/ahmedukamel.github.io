/** Section registry: drives the header nav, the command palette and scroll-spy. Ids are legacy anchors. */
export const sections = [
  { id: 'projects', label: 'Work', nav: true },
  { id: 'experience', label: 'Experience', nav: true },
  { id: 'skills', label: 'Skills', nav: true },
  { id: 'about', label: 'About', nav: true },
  { id: 'contact', label: 'Contact', nav: 'cta' },
] as const;
