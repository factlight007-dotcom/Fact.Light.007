export interface Technology {
  id: string;
  name: string;
  era: string;
  cost: number;
  description: string;
  prerequisites: string[];
  unlocks: string[];
}

export const TECH_TREE: Technology[] = [
  {
    id: 'agriculture',
    name: 'Agriculture',
    era: 'Stone Age',
    cost: 10,
    description: 'Allows founding cities and farming.',
    prerequisites: [],
    unlocks: ['pottery', 'animal_husbandry']
  },
  {
    id: 'pottery',
    name: 'Pottery',
    era: 'Stone Age',
    cost: 20,
    description: 'Improves food storage.',
    prerequisites: ['agriculture'],
    unlocks: ['writing']
  },
  {
    id: 'mining',
    name: 'Mining',
    era: 'Stone Age',
    cost: 15,
    description: 'Allows extraction of stone and iron.',
    prerequisites: [],
    unlocks: ['bronze_working']
  },
  {
    id: 'bronze_working',
    name: 'Bronze Working',
    era: 'Bronze Age',
    cost: 40,
    description: 'Unlocks early military units.',
    prerequisites: ['mining'],
    unlocks: ['iron_working']
  }
];

export const ERAS = [
  'Stone Age',
  'Bronze Age',
  'Iron Age',
  'Classical Age',
  'Medieval Age',
  'Renaissance',
  'Industrial Age',
  'Modern Age',
  'Information Age',
  'Space Age'
];
