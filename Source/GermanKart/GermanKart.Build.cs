using UnrealBuildTool;
public class GermanKart : ModuleRules
{
	public GermanKart(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore" });
		PrivateDependencyModuleNames.AddRange(new string[] { "Json", "Sockets", "Networking", "RHI", "ApplicationCore", "EngineSettings", "Slate", "SlateCore", "RenderCore", "EOSShared", "EOSSDK" });
		// DLSS und FSR: Die Erweiterungen von NVIDIA und AMD liegen nur auf dem Baurechner im Ordner Plugins und gehören nicht ins Repo. Ohne sie baut das Spiel genauso, nur ohne diese Auswahl
		string Plugins = System.IO.Path.Combine(ModuleDirectory, "..", "..", "Plugins"); bool Hoch = System.IO.Directory.Exists(System.IO.Path.Combine(Plugins, "DLSS")) && System.IO.Directory.Exists(System.IO.Path.Combine(Plugins, "StreamlineDLSSG")) && System.IO.Directory.Exists(System.IO.Path.Combine(Plugins, "FSR"));
		PrivateDefinitions.Add("GK_HOCH=" + (Hoch ? "1" : "0")); if (Hoch) PrivateDependencyModuleNames.AddRange(new string[] { "DLSSBlueprint", "StreamlineDLSSGBlueprint" });
	}
}
