import type { AssistantConfig, StarterPrompt, StarterPromptIcon } from './index';

// Checked by `yarn type-check`: vitest alone does not check types.
describe('starter prompt types', () => {
  it('types a customer config with its own starter prompts', () => {
    const icon: StarterPromptIcon = 'chart';
    const custom: StarterPrompt[] = [
      { label: 'Revenue', prompt: 'Show revenue by month', icon },
      { label: 'Summary', prompt: 'Summarize this dashboard' },
    ];
    const config = {
      starterPrompts: { custom, builtIns: 'first', maxVisible: 4 },
    } satisfies AssistantConfig;

    // @ts-expect-error a position that does not exist is refused
    const wrong: AssistantConfig = { starterPrompts: { builtIns: 'middle' } };

    expect(config.starterPrompts.custom).toHaveLength(2);
    expect(wrong).toBeDefined();
  });
});
