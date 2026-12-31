using UnrealBuildTool;
public class GermanKart : ModuleRules
{
	public GermanKart(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore" });
		PrivateDependencyModuleNames.AddRange(new string[] { "Json", "Sockets", "Networking", "RHI", "ApplicationCore", "EngineSettings", "Slate", "SlateCore", "RenderCore", "EOSShared", "EOSSDK" });
	}
}
