# Macht Probebilder von den Kameras "Probe0" bis "Probe5" und beendet den Editor wieder.
import unreal, os, time
eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem); les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
les.load_level('/Game/Strecken/Reeperbahn/Reeperbahn')
K = sorted([a for a in eas.get_all_level_actors() if a.get_actor_label().startswith('Probe')], key=lambda a: a.get_actor_label())
Z = {'i': 0, 't': time.time(), 'auf': None, 'start': time.time()}
les.editor_set_game_view(True); unreal.SystemLibrary.execute_console_command(None, 'r.ScreenPercentage 100')
def schau(k):
    unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).set_level_viewport_camera_info(k.get_actor_location(), k.get_actor_rotation())
schau(K[0])
def tick(dt):
    n = time.time()
    if n - Z['start'] > 280 or Z['i'] >= len(K): unreal.unregister_slate_post_tick_callback(h); unreal.log('GK Bilder fertig %d' % Z['i']); unreal.SystemLibrary.quit_editor(); return
    if Z['auf'] is None:
        warte = 40 if Z['i'] == 0 else 5
        if n - Z['t'] > warte: Z['auf'] = unreal.AutomationLibrary.take_high_res_screenshot(1920, 1080, 'probe%d.png' % Z['i'], K[Z['i']], delay=.5)
    elif Z['auf'].is_task_done():
        Z['i'] += 1; Z['auf'] = None; Z['t'] = n
        if Z['i'] < len(K): schau(K[Z['i']])
h = unreal.register_slate_post_tick_callback(tick)
