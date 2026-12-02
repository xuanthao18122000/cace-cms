import type { TeamMatchSettings } from '@/types'
import { request } from './client'

export const teamMatchApi = {
  get: () => request<TeamMatchSettings>('/admin/team-match/settings'),
  save: (body: TeamMatchSettings) => request<TeamMatchSettings>('/admin/team-match/settings', { method: 'PUT', body }),
}
