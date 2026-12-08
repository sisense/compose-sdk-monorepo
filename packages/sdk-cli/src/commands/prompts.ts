import inquirer from 'inquirer';
import type { ArgumentsCamelCase } from 'yargs';

/**
 * Asks for the password of the given user in the terminal, masking the input. A blank answer is
 * refused and asked again.
 *
 * @param username - The username shown in the prompt.
 * @returns A promise of the answers; the password is in `maskedPassword`.
 */
export const promptPasswordInteractive = (username: string) =>
  inquirer.prompt<ArgumentsCamelCase<{ maskedPassword: string }>>([
    {
      type: 'password',
      name: 'maskedPassword',
      mask: '*',
      message: `Enter password for username '${username}':`,
      validate: (answer: string) => {
        if (!answer || answer === '') {
          return 'Password cannot be blank';
        }
        return true;
      },
    },
  ]);
