import type { GrantRulesProseContext } from '../creature/grants/resolve-grant-rules-prose'
import type { SaveDcContext } from '../creature/save-dc/resolve-save-dc'

export type TraitFacingHost =
  | ({ host: 'species' } & GrantRulesProseContext)
  | { host: 'monster'; subject: string; lairEnabled: boolean; saveDcContext?: SaveDcContext }
