import { useColorScheme } from 'react-native';
import { useData } from './DataProvider';
import { dark, light, type Palette } from './palette';

/** The colours to use now: the user's choice in the Team tab, or the phone's setting. */
export function useTheme(): Palette {
  const phone = useColorScheme();
  const { look } = useData().data;
  return (look === 'auto' ? phone === 'dark' : look === 'dark') ? dark : light;
}
