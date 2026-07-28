import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import OfflineBanner from './OfflineBanner';

describe('OfflineBanner Component', () => {
  it('is visually hidden when visible is false', () => {
    const { container } = render(<OfflineBanner visible={false} />);
    const outerDiv = container.firstChild;
    expect(outerDiv).toHaveStyle({ opacity: '0', maxHeight: '0px' });
  });

  it('renders correctly when visible is true', () => {
    render(<OfflineBanner visible={true} />);
    expect(screen.getByText(/You're offline/i)).toBeInTheDocument();
    expect(screen.getByText(/Working from cached data/i)).toBeInTheDocument();
  });
});
