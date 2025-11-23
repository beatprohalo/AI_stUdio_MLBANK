import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useHistory } from '../hooks/useHistory';

describe('useHistory', () => {
  it('initializes with correct state', () => {
    const { result } = renderHook(() => useHistory(0));
    
    expect(result.current.state).toBe(0);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it('updates state correctly', () => {
    const { result } = renderHook(() => useHistory(0));
    
    act(() => {
      result.current.set(1);
    });
    
    expect(result.current.state).toBe(1);
    expect(result.current.canUndo).toBe(true);
  });

  it('performs undo correctly', () => {
    const { result } = renderHook(() => useHistory(0));
    
    act(() => {
      result.current.set(1);
      result.current.set(2);
      result.current.undo();
    });
    
    expect(result.current.state).toBe(1);
    expect(result.current.canRedo).toBe(true);
  });

  it('performs redo correctly', () => {
    const { result } = renderHook(() => useHistory(0));
    
    act(() => {
      result.current.set(1);
      result.current.set(2);
      result.current.undo();
      result.current.redo();
    });
    
    expect(result.current.state).toBe(2);
    expect(result.current.canRedo).toBe(false);
  });

  it('clears future when setting after undo', () => {
    const { result } = renderHook(() => useHistory(0));
    
    act(() => {
      result.current.set(1);
      result.current.set(2);
      result.current.undo();
      result.current.set(3);
    });
    
    expect(result.current.state).toBe(3);
    expect(result.current.canRedo).toBe(false);
  });
});
