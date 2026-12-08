/**
 * @format
 */

import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { plainText, toolLabel } from '../src/toolLabels';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('react-native-keychain', () => ({
  getGenericPassword: jest.fn(async () => false),
  setGenericPassword: jest.fn(async () => true),
  resetGenericPassword: jest.fn(async () => true),
}));

test('shows the sign-in screen when no token is saved', async () => {
  let tree: ReactTestRenderer.ReactTestRenderer | undefined;

  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });

  expect(JSON.stringify(tree!.toJSON())).toContain('مساعد كيان النهضة');
});

test('names the site tools in Arabic', () => {
  expect(toolLabel('mcp_tools_create_article')).toBe('نشر مقال جديد');
  expect(toolLabel('unknown_tool')).toBe('unknown_tool');
});

test('turns light markdown into plain text', () => {
  expect(plainText('## عنوان\n- **أول**\n[رابط](https://x.sa)')).toBe('عنوان\n• أول\nرابط (https://x.sa)');
});
