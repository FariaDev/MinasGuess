export function createRootExperienceLoader<TCore, TModeSelection>({
  loadCore,
  loadModeSelection,
}: Readonly<{
  loadCore: () => Promise<TCore>
  loadModeSelection: () => Promise<TModeSelection>
}>) {
  let corePromise: Promise<TCore> | null = null
  let modeSelectionPromise: Promise<TModeSelection> | null = null

  const loadCoreOnce = () => corePromise ??= loadCore()
  const loadModeSelectionOnce = () => modeSelectionPromise ??= loadModeSelection()

  return {
    loadCore: loadCoreOnce,
    loadModes(): Promise<readonly [TCore, TModeSelection]> {
      return Promise.all([
        loadCoreOnce(),
        loadModeSelectionOnce(),
      ] as const)
    },
  }
}
