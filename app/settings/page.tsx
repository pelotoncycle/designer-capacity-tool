export default function SettingsPage() {
  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Configure Asana connection, team roster, and sync preferences
        </p>
      </div>

      {/* Asana connection */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <h2 className="font-semibold text-slate-900">Asana Integration</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Asana Access Token
            </label>
            <input
              type="password"
              placeholder="Paste your Asana PAT here…"
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 bg-slate-50"
            />
            <p className="text-xs text-slate-400 mt-1.5">
              Generate a Personal Access Token at{" "}
              <a
                href="https://app.asana.com/0/my-apps"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:underline"
              >
                app.asana.com/0/my-apps
              </a>
              . Store it in your{" "}
              <code className="bg-slate-100 px-1 py-0.5 rounded text-xs">.env.local</code> as{" "}
              <code className="bg-slate-100 px-1 py-0.5 rounded text-xs">ASANA_ACCESS_TOKEN</code>.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Workspace GID
            </label>
            <input
              type="text"
              placeholder="e.g. 498346170860+..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 bg-slate-50"
            />
            <p className="text-xs text-slate-400 mt-1.5">
              Set as{" "}
              <code className="bg-slate-100 px-1 py-0.5 rounded text-xs">ASANA_WORKSPACE_GID</code> in your environment.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Project GIDs to Track
            </label>
            <textarea
              placeholder="One GID per line, or comma-separated…"
              rows={4}
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 bg-slate-50 font-mono"
            />
            <p className="text-xs text-slate-400 mt-1.5">
              Set as{" "}
              <code className="bg-slate-100 px-1 py-0.5 rounded text-xs">ASANA_PROJECT_GIDS</code> (comma-separated) in your environment.
            </p>
          </div>
        </div>

        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 text-sm">
          <p className="font-medium text-indigo-800 mb-2">Required Asana Custom Fields</p>
          <p className="text-indigo-700 text-xs mb-3">
            Add these custom fields to your Asana tasks for full bandwidth tracking:
          </p>
          <div className="space-y-1.5">
            {[
              ["Allocation (%)", "Number", "Designer's time allocation (0–100)"],
              ["Designer Role", "Text", "e.g. Lead Designer, Contributor"],
              ["Status", "Enum", "in_progress, not_started, blocked, on_hold, complete"],
              ["Priority", "Enum", "High, Medium, Low"],
              ["% Complete", "Number", "Progress 0–100"],
              ["Team", "Text", "e.g. Consumer, CFX, Ecomm"],
            ].map(([field, type, desc]) => (
              <div key={field} className="flex gap-2 text-xs">
                <code className="bg-white border border-indigo-200 px-1.5 py-0.5 rounded text-indigo-700 shrink-0">
                  {field}
                </code>
                <span className="text-indigo-500 shrink-0">({type})</span>
                <span className="text-indigo-600">{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sync settings */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-semibold text-slate-900">Sync Preferences</h2>
        <div className="flex items-center justify-between py-2 border-b border-slate-100">
          <div>
            <div className="text-sm font-medium text-slate-700">Auto-sync interval</div>
            <div className="text-xs text-slate-400">How often to refresh from Asana</div>
          </div>
          <select className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-slate-50">
            <option>Every 5 minutes</option>
            <option>Every 15 minutes</option>
            <option>Every 30 minutes</option>
            <option>Hourly</option>
          </select>
        </div>
        <div className="flex items-center justify-between py-2">
          <div>
            <div className="text-sm font-medium text-slate-700">Include completed projects</div>
            <div className="text-xs text-slate-400">Show finished projects in the projects list</div>
          </div>
          <div className="w-10 h-5 bg-indigo-500 rounded-full relative cursor-pointer">
            <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
          </div>
        </div>
      </section>

      {/* Save */}
      <div className="flex justify-end">
        <button className="bg-indigo-600 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors">
          Save Settings
        </button>
      </div>
    </div>
  );
}
