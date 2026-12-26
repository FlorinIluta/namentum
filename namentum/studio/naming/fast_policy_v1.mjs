                                                                                                                                         
                                                                                                           
  
                                                                                                                                          
                                                                                                                                        
                                                                                                                                        
export const FAST_POLICY = Object.freeze({
  id: 'NIME_C6_FAST_BOARD_V1',
  packet_schema: 't1.suggested_territory_packet.v1',
  source_kind: 'S',
  source_authority: 'suggested_territory',
  source_label: 'suggested territory word (proposed by a territory provider; no dictionary relation to your product is claimed)',
  territories: Object.freeze({
    want: 3, min_words: 3,
    relevance: Object.freeze({anchored: 1, unanchored: .5, unknown: .6}),
    diversity: Object.freeze({shared_word: .5, same_kind: .25}),
    genericity: Object.freeze({weight: .6, saturate: 2, word_rank: .06}),
  }),
  stem_class_delta: Object.freeze({concrete: 0, animal: -.03, abstract: -.02, other: -.02}),
  concrete_lexfiles: Object.freeze(['noun.artifact', 'noun.object', 'noun.location', 'noun.substance', 'noun.plant', 'noun.food', 'noun.phenomenon', 'noun.body']),
  abstract_lexfiles: Object.freeze(['noun.act', 'noun.attribute', 'noun.cognition', 'noun.communication', 'noun.feeling', 'noun.state', 'noun.event', 'noun.process', 'noun.relation', 'noun.time', 'noun.quantity', 'noun.motive', 'noun.possession', 'noun.shape', 'noun.group', 'noun.person']),
                                                                                               
  mechanisms: Object.freeze({
    forms: Object.freeze({roles: ['brand'], label: 'Made from your words', quota: 4}),
    blends: Object.freeze({roles: ['fusion', 'blend'], label: 'Your words blended', quota: 3}),
    sound: Object.freeze({roles: ['sound'], label: 'Invented for sound', quota: 4}),
    compound: Object.freeze({roles: ['compound'], label: 'Your word + a naming word', quota: 1}),
  }),
  island_type: Object.freeze({brand: 'near_word', fusion: 'splice', blend: 'splice', compound: 'compound', sound: 'invented'}),
                                                                                                                                      
  sound: Object.freeze({proposals: 2400, phoneme_share: .62, template_pool: 12000}),
  board: Object.freeze({
    target: 12, max: 14,
    per_source: 3,                                                                                                         
    per_source_territory: 1,
    per_ending_family: 2,
    min_edit_distance: 2,
    shared_start: 5,
    floor: .74,
    person_name_penalty: .10,                                                                                                     
    proper_name_penalty: .04,                                                               
    fill_extra: 2,                                                                                   
    territory_section: 6,                                                 
    more_per_group: 8,
  }),
});
