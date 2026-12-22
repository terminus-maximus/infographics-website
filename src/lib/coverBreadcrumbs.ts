// The first label identifies a section. A new section must specify its destination.
export const coverSections = {
  Tacticus: '/',
  'Guild Raid': '/guild-raid/',
  'Guild Wars': '/guild-wars/',
  Campaigns: '/campaigns/',
  'Campaign Event': '/campaign-event/',
  'Hero Guides': '/heroes/',
  'Archived rankings': '/heroes/top-10/#previous-editions',
  'Hero Release Event': '/hre/',
  'Machines of War': '/incursion-mow/',
  'Tacticus news': '/news/',
} as const;

// A date or count after the link stays part of the caption.
type Crumb = { label: string; href: string; suffix?: string };

export interface CoverBreadcrumbs {
  prefix?: keyof typeof coverSections;
  kicker: string | Crumb | Crumb[];
}

export const guildRaidCrumb = { label: 'Guild Raid', href: coverSections['Guild Raid'] };

export function heroFilter(field: 'alliance' | 'faction', label: string): Crumb {
  const filter = new URLSearchParams({ [field]: label, sort: 'overall', direction: 'desc' });
  return { label, href: `/heroes/#${filter}` };
}
