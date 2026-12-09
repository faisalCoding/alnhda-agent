/**
 * @format
 */

import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { describeApproval, plainText, toolLabel } from '../src/toolLabels';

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

test('names the data a site-data tool works on', () => {
  expect(toolLabel('find_site_records', { data: 'advertising_licences' })).toBe('البحث في البيانات: رخص الإعلان');
});

test('lists what an approval would change, field by field', () => {
  const { title, rows } = describeApproval({
    id: 'call-1',
    tool: 'update_site_record',
    arguments: { data: 'units', id: 12, changes: '{"price": 1850000, "offer": null}' },
  });

  expect(title).toBe('تعديل بيانات: الوحدات');
  expect(describeApproval({ id: 'call-2', tool: 'delete_site_record', arguments: { data: 'units', id: 12 } }).deletes).toBe(true);
  expect(rows).toEqual([
    ['id', '12'],
    ['price', '1850000'],
    ['offer', '—'],
  ]);
});
