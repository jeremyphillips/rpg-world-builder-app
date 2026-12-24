import { clientSafetyGuards } from '@rpg/config/eslint/client-safety-guards'
import react from '@rpg/config/eslint/react'

export default [...react, ...clientSafetyGuards]
