#pragma once
// Sprachen: Im Code stehen die deutschen Texte, Content/Daten/Sprachen/<Kürzel>.txt übersetzt sie beim Zeichnen.
// Eine neue Sprache braucht nur eine neue Datei dort.
#include "CoreMinimal.h"

namespace GK
{
	FString Tr(const FString& Deutsch); // Text in der gewählten Sprache, ohne Übersetzung bleibt er deutsch
	FString Sprachname(); // so heißt die gewählte Sprache in ihrer eigenen Sprache
	void SpracheWeiter(int32 Schritt); // nächste oder vorige Sprache, wird gespeichert
}
