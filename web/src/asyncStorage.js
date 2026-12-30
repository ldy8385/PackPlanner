/** '@react-native-async-storage/async-storage' 대신 쓴다 */
import { transact } from './idb';

export default {
  getItem: async key => (await transact('settings', 'readonly', store => store.get(key))) ?? null,
  setItem: async (key, value) => {
    await transact('settings', 'readwrite', store => store.put(value, key));
  },
};
