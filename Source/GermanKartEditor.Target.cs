using UnrealBuildTool;
public class GermanKartEditorTarget : TargetRules
{
	public GermanKartEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor; DefaultBuildSettings = BuildSettingsVersion.Latest; IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		WindowsPlatform.CompilerVersion = "14.50.35717";
		ExtraModuleNames.Add("GermanKart");
	}
}
