import type { CompleteThemeSettingsInternal } from '../../../../../types';
import { getCustomPaginationStyles } from './get-custom-pagination-styles';

describe('getCustomPaginationStyles', () => {
  it('should return the correct pagination styles based on the theme settings', () => {
    const themeSettings = {
      chart: {
        textColor: 'black',
        secondaryTextColor: 'gray',
      },
      typography: {
        fontFamily: 'Open Sans',
      },
    } as CompleteThemeSettingsInternal;

    const result = getCustomPaginationStyles(themeSettings);

    const expectedStyles = {
      '& .MuiPagination-ul': {
        flexWrap: 'nowrap',
      },
      '& .MuiPaginationItem-circular.Mui-selected': {
        color: 'black',
      },
      '& .MuiPaginationItem-circular': {
        color: 'gray',
        fontFamily: 'Open Sans',
      },
    };

    expect(result).toEqual(expectedStyles);
  });
});
