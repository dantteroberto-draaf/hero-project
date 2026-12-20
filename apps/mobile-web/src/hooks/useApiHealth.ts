import { useQuery } from '@tanstack/react-query';
import { fetchHealth } from '../services/api';

export function useApiHealth() {
  return useQuery({
    queryKey: ['api-health'],
    queryFn: fetchHealth,
    retry: 1,
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
}
