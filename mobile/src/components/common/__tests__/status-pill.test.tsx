import { render } from '@testing-library/react-native';

import { StatusPill } from '@/components/common/status-pill';

describe('<StatusPill />', () => {
  it('announces the offline state to assistive technologies', async () => {
    const screen = await render(<StatusPill status="offline" />);

    expect(screen.getByText('Hors connexion')).toBeOnTheScreen();
    expect(screen.getByLabelText('État du réseau : Hors connexion')).toBeOnTheScreen();
  });
});
