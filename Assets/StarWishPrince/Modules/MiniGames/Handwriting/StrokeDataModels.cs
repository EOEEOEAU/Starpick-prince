using System;
using System.Collections.Generic;

namespace StarWishPrince.MiniGames.Handwriting
{
    /// <summary>
    /// Normalised 2D point inside a character writing square where (0,0) is top-left and (1,1) is bottom-right.
    /// </summary>
    [Serializable]
    public struct StrokePoint2D
    {
        /// <summary>Normalised horizontal coordinate [0, 1].</summary>
        public float x;

        /// <summary>Normalised vertical coordinate [0, 1].</summary>
        public float y;

        /// <summary>Creates a new <see cref="StrokePoint2D"/>.</summary>
        public StrokePoint2D(float x, float y)
        {
            this.x = x;
            this.y = y;
        }
    }

    /// <summary>
    /// Definition of a single standard stroke inside a Traditional Chinese character.
    /// </summary>
    [Serializable]
    public class StrokeDefinition
    {
        /// <summary>Stroke name in Traditional Chinese (e.g. "橫", "豎", "撇", "捺").</summary>
        public string strokeName;

        /// <summary>Ordered normalised waypoints from start to end.</summary>
        public List<StrokePoint2D> waypoints = new List<StrokePoint2D>();
    }

    /// <summary>
    /// Hong Kong EDB standard stroke-order specification for one character.
    /// </summary>
    [Serializable]
    public class CharacterStrokeSpec
    {
        /// <summary>Target Traditional Chinese character (e.g. "木").</summary>
        public string character;

        /// <summary>Grade level (e.g. "P1").</summary>
        public string gradeLevel;

        /// <summary>Ordered strokes following HK EDB stroke-order rules.</summary>
        public List<StrokeDefinition> strokes = new List<StrokeDefinition>();
    }

    /// <summary>
    /// Wrapper for JSON serialisation of multiple character stroke specs.
    /// </summary>
    [Serializable]
    public class StrokeBankWrapper
    {
        /// <summary>Schema version.</summary>
        public int schemaVersion = 1;

        /// <summary>Character stroke specifications.</summary>
        public List<CharacterStrokeSpec> characters = new List<CharacterStrokeSpec>();
    }
}
