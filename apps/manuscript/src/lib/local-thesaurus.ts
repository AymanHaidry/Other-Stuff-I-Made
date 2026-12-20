/**
 * Small, bundled English synonym list for private, offline suggestions.
 * It is a curated starter vocabulary, not a complete dictionary.
 */
export const LOCAL_THESAURUS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  good:['excellent','fine','positive','useful','valuable'], bad:['poor','harmful','unpleasant','inferior'],
  happy:['glad','pleased','cheerful','delighted'], sad:['unhappy','sorrowful','downcast'],
  big:['large','great','huge','substantial'], small:['little','tiny','compact','modest'],
  important:['significant','essential','major','vital'], beautiful:['lovely','attractive','elegant','striking'],
  fast:['quick','rapid','swift','speedy'], slow:['gradual','unhurried','sluggish'],
  smart:['clever','bright','intelligent','capable'], difficult:['hard','challenging','demanding','complex'],
  easy:['simple','straightforward','effortless'], begin:['start','commence','initiate'],
  end:['finish','conclude','complete'], help:['assist','support','aid'],
  show:['display','present','demonstrate','reveal'], make:['create','produce','build','form'],
  use:['employ','apply','utilise'], think:['consider','reflect','believe'],
  say:['state','remark','mention','express'], explain:['clarify','describe','illustrate'],
  change:['alter','modify','transform','adjust'], improve:['enhance','refine','upgrade'],
  problem:['issue','difficulty','challenge','concern'], answer:['reply','response','solution'],
  idea:['concept','thought','notion','proposal'], goal:['aim','objective','target','purpose'],
  clear:['plain','obvious','understandable','distinct'], strong:['powerful','robust','firm','solid'],
  weak:['fragile','feeble','limited'], quick:['rapid','swift','prompt'],
  accurate:['correct','precise','exact','reliable'], wrong:['incorrect','mistaken','inaccurate'],
  common:['usual','typical','ordinary','widespread'], rare:['uncommon','scarce','infrequent'],
  create:['make','develop','generate','design'], learn:['study','understand','master'],
  perhaps:['maybe','possibly','conceivably'], however:['nevertheless','still','yet','although'],
  therefore:['thus','hence','consequently','accordingly'], also:['additionally','moreover','furthermore'],
  very:['extremely','highly','remarkably','exceptionally'], many:['numerous','several','countless'],
  enough:['sufficient','adequate','ample'], need:['require','necessitate','call for'],
  want:['wish','desire','hope'], keep:['retain','maintain','preserve'],
  build:['construct','assemble','develop'], find:['discover','locate','identify'],
  different:['distinct','varied','diverse','separate'], same:['identical','equivalent','matching'],
  example:['instance','illustration','case'], benefit:['advantage','value','gain'],
  effect:['impact','result','consequence'], reason:['cause','basis','motive'],
  method:['approach','technique','procedure'], system:['structure','framework','arrangement'],
  finish:['complete','conclude','finalise'], start:['begin','launch','commence'],
  recovered:['restored','regained','reclaimed']
});
