using UnrealBuildTool;
public class GermanKartTarget : TargetRules
{
	public GermanKartTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game; DefaultBuildSettings = BuildSettingsVersion.Latest; IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		WindowsPlatform.CompilerVersion = "14.50.35717";
		ExtraModuleNames.Add("GermanKart");
	}
}
