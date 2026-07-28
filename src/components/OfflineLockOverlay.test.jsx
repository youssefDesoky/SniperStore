import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import OfflineLockOverlay from './OfflineLockOverlay';

describe('OfflineLockOverlay Component', () => {
  it('does not render when visible is false', () => {
    const { container } = render(<OfflineLockOverlay visible={false} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders correctly when visible is true', () => {
    render(<OfflineLockOverlay visible={true} />);
    expect(screen.getByText(/Connection Required/i)).toBeInTheDocument();
    expect(screen.getByText(/offline for more than 6 hours/i)).toBeInTheDocument();
  });
});
