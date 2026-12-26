                                                                                                                                     
                                                                                                                     
export const FAST_POLICY_V2 = Object.freeze({
  id: 'NIME_C6E_FAST_BOARD_V2_3',                                                                                                                                                               
  c6d_id: 'NIME_C6D_FAST_BOARD_V2_2',                                                                                                  
  c6c_id: 'NIME_C6C_FAST_BOARD_V2_1',                                                                                           
                                                                                             
  c4_islands: Object.freeze({B: Object.freeze({roles: ['fusion'], type: 'splice'}), H: Object.freeze({roles: ['blend'], type: 'splice'}), D: Object.freeze({roles: ['brand'], type: 'near_word'}), C: Object.freeze({roles: ['compound'], type: 'compound'}), F: Object.freeze({roles: ['phrase'], type: 'compound'})}),
                                                                                                                                           
                                                                                                                                   
  supply: Object.freeze({c4_per_island: 30, e_rows: 30, g_pool: 120, g_attempts: 9000, g_rows: 20}),
                                                                                                                                        
  board: Object.freeze({target: 12, qd_target: 40, qd_visible: 30, min_edit_distance: 2, shared_start: 5, per_stem: 3, per_ending_family: 2, per_start3: 2, per_evocative: 1, floor_margin: .05, territory_section: 6, more: 24}),
  labels: Object.freeze({forms: 'Made from your words', blends: 'Your words blended', compound: 'Your word + a naming word', phrase: 'An evocative pairing', word: 'An evocative word', sound: 'Invented for sound', wordplay: 'A play on a familiar phrase', territory: 'From a creative direction', pair: 'Two of your ideas joined', idea: 'A word from your idea', root: 'Invented from a meaningful root', twist: 'A real word, lightly changed'}),
  territories: Object.freeze({want: 3}),
                                                                                                                                           
                                                                                                    
  c6d: Object.freeze({brief_material: true, finish: true}),
                                                                                                                                        
                                                                                   
                                                                             
  c6e: Object.freeze({sound_supply: true, finish: true, evocative_rows: 10}),
  context_cache: 3,                                                                                  
  concrete_lexfiles: Object.freeze(['noun.artifact', 'noun.object', 'noun.location', 'noun.substance', 'noun.plant', 'noun.food', 'noun.phenomenon', 'noun.body']),
  abstract_lexfiles: Object.freeze(['noun.act', 'noun.attribute', 'noun.cognition', 'noun.communication', 'noun.feeling', 'noun.state', 'noun.event', 'noun.process', 'noun.relation', 'noun.time', 'noun.quantity', 'noun.motive', 'noun.possession', 'noun.shape', 'noun.group', 'noun.person']),
});
