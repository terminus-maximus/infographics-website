import {courses} from './courses.ts';
export interface Path {
  slug: string;
  section?:string; source?:string; track?:string;
  title: string;
  intro: string;
  keys: string[];
}
export const paths: Path[] = [
  { slug: 'first-10', title: 'Your First 10 Battles',
    intro: 'Land your first squad, line up a shot and learn when to hold fire.',
    keys:['bellator-1','wrath','shock','bellator-2','strategy','overwatch','boltstorm','frag-bomb','push','nightshroud'] },
  { slug: 'summons', title: 'Mastering Summons',
    intro: 'Find room to land, earn another attack and turn one kill into a new ally.',
    keys:['bellator-1','bellator-2','bellator-3','shock','strategy','horror','bloodletter','waaagh','first-screamer'] },
  { slug: 'thousand-sons', title: 'Advanced Thousand Sons Combos',
    intro: 'Start the chain, swap Abraxas out of a crowd and set up a second missile with Psychic damage.',
    keys:['first-screamer','swap','toth-shot','missiles','cannon-after-cast'] },
  { slug:'overwatch',title:'Crossing Overwatch',
    intro:'Hold a lane, draw out the first shot and get a fragile unit across safely.',
    keys:['overwatch','nightshroud','revas-break-overwatch','sy-gex-leave-overwatch','mataneo-slip-past-overwatch'] },
  { slug:'guild-raid',title:'Guild Raid Teamwork',
    intro:'Practise positioning a damage buff, timing a charge and getting another attack from a Mechanical ally. These are drills for the team, with no boss-specific modifiers.',
    keys:['doom','command','ragnar-check-the-weapon','trajann-overlap','rho-step-through','actus-repair-at-full'] },
  { slug:'guild-war',title:'Guild War Counterplay',
    intro:'Spot a dangerous reaction, handle a delayed strike and stop a defender from coming back. Each board isolates one decision before terrain and building bonuses.',
    keys:['jaeger-avoid-the-intercept','ulf-before-the-active','revas-break-overwatch','shosyl-cancel-the-launch','deny-time-flux'] },
  ...courses,
];
