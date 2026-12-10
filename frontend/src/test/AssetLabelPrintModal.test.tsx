import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { AssetLabelPrintModal } from '../components/AssetLabelPrintModal';

// Mock dependencies
vi.mock('../lib/api', () => ({
  default: {
    post: vi.fn(),
    patch: vi.fn()
  }
}));

vi.mock('react-qr-code', () => ({
  default: () => <div data-testid="qr-code" />
}));

vi.mock('react-barcode', () => ({
  default: () => <div data-testid="barcode" />
}));

describe('AssetLabelPrintModal', () => {
  const mockAssets = [
    { id: '1', assetName: 'Laptop Dell', assetCode: 'DELL-001', status: 'IN_USE', purchaseDate: '2026-08-24T00:00:00.000Z' },
    { id: '2', assetName: 'Monitor LG', assetCode: '', status: 'IN_STORE' } // Missing code
  ];

  it('renders correctly when open', () => {
    render(
      <AssetLabelPrintModal 
        isOpen={true} 
        onClose={() => {}} 
        assets={mockAssets} 
      />
    );
    
    expect(screen.getByText('In tem tài sản')).toBeInTheDocument();
    expect(screen.getAllByText('Laptop Dell').length).toBeGreaterThan(0);
  });

  it('displays a warning for assets with missing codes', () => {
    render(
      <AssetLabelPrintModal 
        isOpen={true} 
        onClose={() => {}} 
        assets={mockAssets} 
      />
    );
    
    // Using a more flexible matcher for the Vietnamese text
    expect(screen.getByText(/chưa có mã sẽ bị loại khỏi danh sách in/i)).toBeInTheDocument();
  });

  it('displays the purchase date on the asset label', () => {
    render(
      <AssetLabelPrintModal
        isOpen={true}
        onClose={() => {}}
        assets={mockAssets}
      />
    );

    expect(screen.getAllByText(/24\/0?8\/2026/).length).toBeGreaterThan(0);
  });

  it('handles fallback asset code mapping correctly', () => {
    const assetsWithVariousCodes = [
      { id: '3', assetName: 'Test 1', asset_code: 'CODE-A' },
      { id: '4', assetName: 'Test 2', code: 'CODE-B' }
    ];

    render(
      <AssetLabelPrintModal 
        isOpen={true} 
        onClose={() => {}} 
        assets={assetsWithVariousCodes} 
      />
    );

    // Codes appear in both list and preview, so we use getAllByText
    expect(screen.getAllByText('CODE-A').length).toBeGreaterThan(0);
    expect(screen.getAllByText('CODE-B').length).toBeGreaterThan(0);
  });

  it('returns null when isOpen is false', () => {
    const { container } = render(
      <AssetLabelPrintModal 
        isOpen={false} 
        onClose={() => {}} 
        assets={mockAssets} 
      />
    );
    
    expect(container.firstChild).toBeNull();
  });
});

describe('AssetLabelPrintModal - tem dọc 2 tem/hàng', () => {
  it('places two portrait labels side by side on each 80x60mm row', () => {
    window.localStorage.setItem('assetLabelPrint.size', '40x60mm-2col');
    const assets = [
      { id: 'a', assetName: 'A', assetCode: 'C-A' },
      { id: 'b', assetName: 'B', assetCode: 'C-B' },
      { id: 'c', assetName: 'C', assetCode: 'C-C' },
    ];
    const { container } = render(
      <AssetLabelPrintModal isOpen={true} onClose={() => {}} assets={assets} />
    );

    const sheets = container.querySelectorAll('#print-area .label-sheet-portrait');
    expect(sheets.length).toBe(2);
    expect(sheets[0].querySelectorAll('.asset-label-portrait').length).toBe(2);
    expect(sheets[1].querySelectorAll('.asset-label-portrait').length).toBe(1);
    expect(screen.getByTestId('portrait-sheet-preview')).toBeInTheDocument();
    expect(screen.getByText(/Tem dọc 2 tem\/hàng/)).toBeInTheDocument();
    window.localStorage.removeItem('assetLabelPrint.size');
  });
});

describe('AssetLabelPrintModal - số tem mỗi tài sản', () => {
  it('fills the right-hand label with the second copy of the same asset', () => {
    window.localStorage.setItem('assetLabelPrint.size', '40x60mm-2col');
    const { container } = render(
      <AssetLabelPrintModal isOpen={true} onClose={() => {}} assets={[{ id: 'a', assetName: 'A', assetCode: 'C-A' }]} />
    );

    let sheets = container.querySelectorAll('#print-area .label-sheet-portrait');
    expect(sheets.length).toBe(1);
    expect(sheets[0].querySelectorAll('.asset-label-portrait').length).toBe(1);

    fireEvent.change(screen.getByLabelText('Số tem mỗi tài sản'), { target: { value: '2' } });

    sheets = container.querySelectorAll('#print-area .label-sheet-portrait');
    expect(sheets.length).toBe(1);
    expect(sheets[0].querySelectorAll('.asset-label-portrait').length).toBe(2);
    expect(screen.getByTestId('portrait-sheet-preview').querySelectorAll('.asset-label-portrait').length).toBe(2);
    expect(screen.getByText(/Tổng cộng 2 tem – 1 hàng/)).toBeInTheDocument();
    window.localStorage.removeItem('assetLabelPrint.size');
  });
});
