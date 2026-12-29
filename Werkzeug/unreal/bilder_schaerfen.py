# Stellt alle vorhandenen Streckenbilder auf saubere Maße und volle Schärfe um (neue Strecken bekommen das schon beim Import)
import unreal, re, os, ast
q = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'strecke_bauen.py'), encoding='utf8').read(); f = next(n for n in ast.parse(q).body if isinstance(n, ast.FunctionDef) and n.name == 'scharf'); exec(compile(ast.Module([f], []), 'scharf', 'exec'))
E = unreal.EditorAssetLibrary; n = 0
for a in E.list_assets('/Game/Strecken', True) + E.list_assets('/Game/Fuhrpark', True):
    if '/T_' not in a or 'Vorschau' in a: continue
    x = unreal.load_asset(a)
    if isinstance(x, unreal.Texture2D) and x.get_editor_property('address_x') == unreal.TextureAddress.TA_CLAMP: scharf(x); E.save_loaded_asset(x); n += 1
unreal.log(f'GK geschärft {n}'); unreal.log('GK FERTIG')
