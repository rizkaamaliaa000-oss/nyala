import { useQuery } from '@tanstack/react-query';
import api from '../services/api';

export function useScoringConfig() {
  return useQuery({ queryKey: ['scoring'], queryFn: () => api.get('/scoring/config').then((r) => r.data) });
}
