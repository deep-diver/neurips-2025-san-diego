"""Pronunciation hints for the English narration and mouth animation."""
import re

def spoken(line):
 # Only the model's input uses pronunciation hints. Captions preserve the
 # exact terms a visitor would search for in the paper.
 lexicon={'GPU':'G P U','GPUs':'G P yous','LLMs':'L L Ems','LLM':'L L M','AI':'A I','RL':'R L','RGB':'R G B','PDF':'P D F',
          'ImageNet':'Image Net','WebArena':'Web Arena','LayerCast':'Layer Cast','OpenAI':'Open A I','3D':'three dimensional','2D':'two dimensional','VR':'V R','MRI':'M R I','SDE':'S D E'}
 return re.sub(r'\b(?:'+'|'.join(map(re.escape,lexicon))+r')\b',lambda m:lexicon[m.group()],line)

