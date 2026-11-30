# English lines of the old (painted) games; see hu.py.
W={1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten',11:'eleven',12:'twelve',13:'thirteen',14:'fourteen',15:'fifteen',16:'sixteen',17:'seventeen',18:'eighteen',19:'nineteen',20:'twenty',21:'twenty-one',22:'twenty-two'}
same=lambda ls:[(s,s) for s in ls]
B={}
B['fm']=('cheerful',same(['Clever! So few cookies!']))
B['shop1']=('cheerful',[(f'This costs {n} acorns. Pay exactly!',f'This costs {W[n]} acorns. Pay exactly!') for n in range(2,12)])
B['shop2']=('cheerful',[(f'This costs {n} acorns. Pay exactly!',f'This costs {W[n]} acorns. Pay exactly!') for n in range(12,23)])
B['shop3']=('playful',[(f'That’s more than {n}! Take a coin back.',f'That’s more than {W[n]}! Take a coin back.') for n in range(2,12)])
B['shop4']=('playful',[(f'That’s more than {n}! Take a coin back.',f'That’s more than {W[n]}! Take a coin back.') for n in range(12,23)]+same(['Exactly right! Enjoy!']))
B['pup']=('cheerful',same(['Tap a patch and a puppy sits there','Tap the patches where no puppy can go','Two puppies in one row? They do not like that!','Two puppies in one column? They do not like that!','This colour already has its puppy!','Too close! Puppies must not touch.','This row has no room left for a puppy. Take one back!','This column has no room left for a puppy. Take one back!','This colour has no room left for a puppy. Take one back!','This puppy was here first. It stays!','Every puppy has its spot!','Perfect! Happy puppies!','That puppy was in the wrong spot.','Here is a good spot for one puppy.']))
C=['orange','green','purple','pink','light blue','peach','mint green','lilac','brown','red-orange','yellow-orange','yellow-green','blue-green','blue-violet','red-violet','deep pink','pale pink','pale blue','sky blue']
P=['red','yellow','blue','white']
B['rb1']=('cheerful',[(f'I would love a {c} mane!',)*2 for c in C])
B['rb2']=('playful',[(f'That made {c}. Compare it with my wish!',)*2 for c in P+C])
B['rb3']=('cheerful',[(f'A tip: it needs some {p}, too!',)*2 for p in P]+[(f'A tip: it needs no {p} at all!',)*2 for p in P]+same(['I would love a mane just like this!','Add another drop, then mix!','The bowl is full. Mix it, or take a drop out!','Mixing, mixing…','Hm, that is another colour. Look below: what went in?','The right paints! Now change how many drops of each.','What a lovely mane. Thank you!'])+[('~That made {made}, not {colour}. Look what went in!','That is not the colour I wished for. Look what went in!')])
B['peg']=('cheerful',same(['I need every letter! I can land on each cloud only once.','I need every letter, then home through the rainbow gate!','I can only fly to the cloud right next to me.','I have been there already. Each cloud only once!','The rainbow gate opens when every letter is in my bag.','Oh, I am stuck! Step back and try another way.','Try this cloud!','No way on from here. Step back a little!','Every letter is in my bag. Thank you!']))
B['hog']=('cheerful',same(['Where is the house with the letter? Lay out the way with arrows!','Ready? Press Go!','Off I go…','Oops, there is no path that way! Fix the red card.','I am not there yet. I need a few more steps!','No more room for cards. Tap a card to take it away.','The letter has arrived. Thank you!']))
B['tube']=('cheerful',same(['Tap a tube to pick it up','Now tap where to pour','That colour does not match!','That tube is full!','No pours left! Try Undo or Restart.','Sorted!']))
B['feast']=('cheerful',same(['Everyone wishes for something. Who sits where?','I would like to sit by the window.','I would like to sit in front of the cake.','I would like to sit next to my friend.','I would rather not sit next to this one.','I can sit anywhere!','Someone is still sad. Swap them around!','Everyone is happy. Enjoy your meal!']))
if __name__=='__main__':
    import sys
    tone,ls=B[sys.argv[1]]
    print(f'[{tone}] '+'\n[long pause]\n'.join(s for _,s in ls))
