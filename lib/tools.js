// The AI tools we track. Prices are list prices per seat per month (SPEC.md 03).
const TOOLS = [
  {
    id: 'm365',
    name: 'Microsoft 365 Copilot',
    monthlyPrice: 30,
    workflows: ['Copilot Chat', 'Word drafting', 'Outlook summaries', 'Teams recaps'],
  },
  {
    id: 'github',
    name: 'GitHub Copilot',
    monthlyPrice: 19,
    workflows: ['Completions accepted', 'Copilot Chat', 'PR summaries', 'Code review'],
  },
  {
    id: 'meetings',
    name: 'Meeting summariser',
    monthlyPrice: 20,
    workflows: ['Meetings recorded', 'Summaries shared', 'Action items created', 'Ask across meetings'],
  },
];

const TOOLS_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

module.exports = { TOOLS, TOOLS_BY_ID };
